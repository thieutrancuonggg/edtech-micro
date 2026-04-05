export const GET_ATTENDANCE_BY_ENROLLMENT = `
  query GetAttendanceByEnrollment($enrollmentId: uuid!) {
    attendances(
      where: { enrollment_id: { _eq: $enrollmentId } }
      order_by: { class_date: desc }
    ) {
      id
      class_date
      status
      note
      created_at
    }
  }
`;

export const GET_ATTENDANCE_BY_CLASS_DATE = `
  query GetAttendanceByClassDate($classId: uuid!, $classDate: date!) {
    enrollments(
      where: {
        class_id: { _eq: $classId }
        status: { _in: ["active"] }
      }
    ) {
      id
      student {
        id
        full_name
        avatar_url
      }
      attendances(where: { class_date: { _eq: $classDate } }) {
        id
        status
        note
      }
    }
  }
`;

export const UPSERT_ATTENDANCE = `
  mutation UpsertAttendance($object: attendances_insert_input!) {
    insert_attendances_one(
      object: $object
      on_conflict: {
        constraint: attendances_enrollment_id_class_date_key
        update_columns: [status, note, updated_at]
      }
    ) {
      id
      enrollment_id
      class_date
      status
      note
    }
  }
`;

export const BULK_UPSERT_ATTENDANCE = `
  mutation BulkUpsertAttendance($objects: [attendances_insert_input!]!) {
    insert_attendances(
      objects: $objects
      on_conflict: {
        constraint: attendances_enrollment_id_class_date_key
        update_columns: [status, note, updated_at]
      }
    ) {
      affected_rows
      returning {
        id
        enrollment_id
        class_date
        status
      }
    }
  }
`;

export const GET_ATTENDANCE_SUMMARY = `
  query GetAttendanceSummary($enrollmentId: uuid!) {
    attendances_aggregate(where: { enrollment_id: { _eq: $enrollmentId } }) {
      aggregate { count }
    }
    present: attendances_aggregate(
      where: { enrollment_id: { _eq: $enrollmentId }, status: { _eq: "present" } }
    ) {
      aggregate { count }
    }
    absent: attendances_aggregate(
      where: { enrollment_id: { _eq: $enrollmentId }, status: { _eq: "absent" } }
    ) {
      aggregate { count }
    }
    late: attendances_aggregate(
      where: { enrollment_id: { _eq: $enrollmentId }, status: { _eq: "late" } }
    ) {
      aggregate { count }
    }
  }
`;
