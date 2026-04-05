export const GET_CLASSES_BY_COURSE = `
  query GetClassesByCourse($courseId: uuid!, $limit: Int!, $offset: Int!) {
    classes(
      where: { course_id: { _eq: $courseId } }
      limit: $limit
      offset: $offset
      order_by: { created_at: desc }
    ) {
      id
      name
      schedule
      start_date
      end_date
      max_students
      room
      status
      created_at
      course {
        id
        name
        teacher { id full_name }
      }
    }
    classes_aggregate(where: { course_id: { _eq: $courseId } }) {
      aggregate { count }
    }
  }
`;

export const GET_CLASS_BY_ID = `
  query GetClassById($id: uuid!) {
    classes_by_pk(id: $id) {
      id
      course_id
      name
      schedule
      start_date
      end_date
      max_students
      room
      status
      created_at
      updated_at
      course {
        id
        name
        teacher { id full_name email }
      }
      enrollments_aggregate {
        aggregate { count }
      }
    }
  }
`;

export const INSERT_CLASS = `
  mutation InsertClass($object: classes_insert_input!) {
    insert_classes_one(object: $object) {
      id
      name
      course_id
      schedule
      start_date
      end_date
      max_students
      status
      created_at
    }
  }
`;

export const UPDATE_CLASS = `
  mutation UpdateClass($id: uuid!, $set: classes_set_input!) {
    update_classes_by_pk(pk_columns: { id: $id }, _set: $set) {
      id
      name
      status
      updated_at
    }
  }
`;

export const GET_ALL_CLASSES = `
  query GetAllClasses($limit: Int!, $offset: Int!, $where: classes_bool_exp) {
    classes(limit: $limit, offset: $offset, where: $where, order_by: { created_at: desc }) {
      id
      name
      schedule
      start_date
      end_date
      max_students
      room
      status
      course {
        id
        name
        teacher { id full_name }
      }
    }
    classes_aggregate(where: $where) {
      aggregate { count }
    }
  }
`;
