export const GET_ENROLLMENTS_BY_CLASS = `
  query GetEnrollmentsByClass($classId: uuid!, $limit: Int!, $offset: Int!) {
    enrollments(
      where: { class_id: { _eq: $classId } }
      limit: $limit
      offset: $offset
      order_by: { enrolled_at: desc }
    ) {
      id
      status
      enrolled_at
      note
      student {
        id
        full_name
        email
        phone
        avatar_url
      }
    }
    enrollments_aggregate(where: { class_id: { _eq: $classId } }) {
      aggregate { count }
    }
  }
`;

export const GET_ENROLLMENTS_BY_STUDENT = `
  query GetEnrollmentsByStudent($studentId: uuid!, $limit: Int!, $offset: Int!) {
    enrollments(
      where: { student_id: { _eq: $studentId } }
      limit: $limit
      offset: $offset
      order_by: { enrolled_at: desc }
    ) {
      id
      status
      enrolled_at
      class {
        id
        name
        schedule
        start_date
        end_date
        room
        course {
          id
          name
          teacher { id full_name }
        }
      }
    }
  }
`;

export const GET_ENROLLMENT_BY_ID = `
  query GetEnrollmentById($id: uuid!) {
    enrollments_by_pk(id: $id) {
      id
      student_id
      class_id
      status
      enrolled_at
      note
      student {
        id
        full_name
        email
        phone
      }
      class {
        id
        name
        course {
          id
          name
          teacher { id full_name }
        }
      }
    }
  }
`;

export const CHECK_ENROLLMENT_EXISTS = `
  query CheckEnrollmentExists($studentId: uuid!, $classId: uuid!) {
    enrollments(
      where: {
        student_id: { _eq: $studentId }
        class_id: { _eq: $classId }
        status: { _neq: "dropped" }
      }
    ) {
      id
      status
    }
  }
`;

export const INSERT_ENROLLMENT = `
  mutation InsertEnrollment($object: enrollments_insert_input!) {
    insert_enrollments_one(object: $object) {
      id
      student_id
      class_id
      status
      enrolled_at
    }
  }
`;

export const UPDATE_ENROLLMENT_STATUS = `
  mutation UpdateEnrollmentStatus($id: uuid!, $status: enrollment_status!, $note: String) {
    update_enrollments_by_pk(
      pk_columns: { id: $id }
      _set: { status: $status, note: $note, updated_at: "now()" }
    ) {
      id
      status
    }
  }
`;

export const GET_CLASS_ENROLLMENT_COUNT = `
  query GetClassEnrollmentCount($classId: uuid!) {
    enrollments_aggregate(
      where: {
        class_id: { _eq: $classId }
        status: { _in: ["pending", "active"] }
      }
    ) {
      aggregate { count }
    }
  }
`;
