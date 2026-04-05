import { gql } from '@apollo/client';

export const GET_NOTIFICATIONS = gql`
  query GetNotifications($limit: Int!, $offset: Int!, $userId: uuid) {
    notification_logs(
      limit: $limit
      offset: $offset
      where: { user_id: { _eq: $userId } }
      order_by: { created_at: desc }
    ) {
      id type title content channel status sent_at created_at recipient_email
    }
    notification_logs_aggregate(where: { user_id: { _eq: $userId } }) {
      aggregate { count }
    }
  }
`;
