import { gql } from '@apollo/client';

export const GET_USERS = gql`
  query GetUsers($limit: Int!, $offset: Int!, $where: users_bool_exp) {
    users(limit: $limit, offset: $offset, where: $where, order_by: { created_at: desc }) {
      id full_name email phone role status avatar_url created_at
    }
    users_aggregate(where: $where) { aggregate { count } }
  }
`;
