import { gql } from '@apollo/client';

export const GET_CLASSES = gql`
  query GetClasses($limit: Int!, $offset: Int!, $where: classes_bool_exp) {
    classes(limit: $limit, offset: $offset, where: $where, order_by: { created_at: desc }) {
      id name room status start_date end_date max_students schedule
      course { id name subject level }
      enrollments_aggregate { aggregate { count } }
    }
    classes_aggregate(where: $where) { aggregate { count } }
  }
`;

export const GET_CLASS_BY_ID = gql`
  query GetClassById($id: uuid!) {
    classes_by_pk(id: $id) {
      id name room status start_date end_date max_students schedule created_at
      course { id name subject level teacher { id full_name email } }
      enrollments(order_by: { enrolled_at: desc }) {
        id status enrolled_at
        student { id full_name email phone avatar_url }
        grades { id subject score max_score grade_type note }
      }
      fee_plans { id name amount due_date period }
    }
  }
`;
