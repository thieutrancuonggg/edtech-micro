import { gql } from '@apollo/client';

export const GET_COURSES = gql`
  query GetCourses($limit: Int!, $offset: Int!, $where: courses_bool_exp) {
    courses(limit: $limit, offset: $offset, where: $where, order_by: { created_at: desc }) {
      id
      name
      description
      price
      subject
      level
      status
      thumbnail_url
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

export const GET_COURSE_BY_ID = gql`
  query GetCourseById($id: uuid!) {
    courses_by_pk(id: $id) {
      id
      name
      description
      price
      subject
      level
      status
      thumbnail_url
      created_at
      teacher { id full_name email avatar_url }
      classes {
        id
        name
        schedule
        start_date
        end_date
        max_students
        room
        status
        enrollments_aggregate {
          aggregate { count }
        }
      }
    }
  }
`;
