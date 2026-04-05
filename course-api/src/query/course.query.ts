export const GET_COURSES = `
  query GetCourses($limit: Int!, $offset: Int!, $where: courses_bool_exp) {
    courses(limit: $limit, offset: $offset, where: $where, order_by: { created_at: desc }) {
      id
      name
      description
      price
      subject
      level
      thumbnail_url
      status
      created_at
      teacher {
        id
        full_name
        avatar_url
      }
    }
    courses_aggregate(where: $where) {
      aggregate { count }
    }
  }
`;

export const GET_COURSE_BY_ID = `
  query GetCourseById($id: uuid!) {
    courses_by_pk(id: $id) {
      id
      name
      description
      teacher_id
      price
      subject
      level
      thumbnail_url
      status
      created_at
      updated_at
      teacher {
        id
        full_name
        email
        avatar_url
      }
      classes {
        id
        name
        schedule
        start_date
        end_date
        max_students
        room
        status
      }
    }
  }
`;

export const INSERT_COURSE = `
  mutation InsertCourse($object: courses_insert_input!) {
    insert_courses_one(object: $object) {
      id
      name
      description
      teacher_id
      price
      subject
      level
      status
      created_at
    }
  }
`;

export const UPDATE_COURSE = `
  mutation UpdateCourse($id: uuid!, $set: courses_set_input!) {
    update_courses_by_pk(pk_columns: { id: $id }, _set: $set) {
      id
      name
      status
      updated_at
    }
  }
`;

export const DELETE_COURSE = `
  mutation DeleteCourse($id: uuid!) {
    update_courses_by_pk(
      pk_columns: { id: $id }
      _set: { deleted_at: "now()" }
    ) {
      id
    }
  }
`;
