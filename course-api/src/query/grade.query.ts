export const GET_GRADES_BY_ENROLLMENT = `
  query GetGradesByEnrollment($enrollmentId: uuid!) {
    grades(
      where: { enrollment_id: { _eq: $enrollmentId } }
      order_by: { created_at: desc }
    ) {
      id
      grade_type
      score
      max_score
      weight
      note
      created_at
      updated_at
    }
  }
`;

export const INSERT_GRADE = `
  mutation InsertGrade($object: grades_insert_input!) {
    insert_grades_one(object: $object) {
      id
      enrollment_id
      grade_type
      score
      max_score
      weight
      note
      created_at
    }
  }
`;

export const UPDATE_GRADE = `
  mutation UpdateGrade($id: uuid!, $set: grades_set_input!) {
    update_grades_by_pk(pk_columns: { id: $id }, _set: $set) {
      id
      grade_type
      score
      updated_at
    }
  }
`;

export const DELETE_GRADE = `
  mutation DeleteGrade($id: uuid!) {
    delete_grades_by_pk(id: $id) {
      id
    }
  }
`;

export const GET_CLASS_GRADE_REPORT = `
  query GetClassGradeReport($classId: uuid!) {
    enrollments(
      where: { class_id: { _eq: $classId }, status: { _in: ["active", "completed"] } }
    ) {
      id
      student {
        id
        full_name
        email
      }
      grades {
        id
        grade_type
        score
        max_score
        weight
      }
    }
  }
`;
