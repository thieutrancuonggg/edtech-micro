import { gql } from '@apollo/client';

export const GET_ENROLLMENTS = gql`
  query GetEnrollments($limit: Int!, $offset: Int!, $where: enrollments_bool_exp) {
    enrollments(limit: $limit, offset: $offset, where: $where, order_by: { enrolled_at: desc }) {
      id status enrolled_at
      student { id full_name email phone avatar_url }
      class {
        id name status
        course { id name subject }
      }
    }
    enrollments_aggregate(where: $where) { aggregate { count } }
  }
`;
