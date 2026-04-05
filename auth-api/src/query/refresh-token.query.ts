export const INSERT_REFRESH_TOKEN = `
  mutation InsertRefreshToken($object: refresh_tokens_insert_input!) {
    insert_refresh_tokens_one(object: $object) {
      id
      user_id
      expires_at
      created_at
    }
  }
`;

export const GET_REFRESH_TOKEN_BY_USER = `
  query GetRefreshTokenByUser($userId: uuid!) {
    refresh_tokens(
      where: {
        user_id: { _eq: $userId }
        revoked_at: { _is_null: true }
        expires_at: { _gt: "now()" }
      }
      order_by: { created_at: desc }
      limit: 1
    ) {
      id
      token_hash
      expires_at
    }
  }
`;

export const REVOKE_REFRESH_TOKEN = `
  mutation RevokeRefreshToken($id: uuid!) {
    update_refresh_tokens_by_pk(
      pk_columns: { id: $id }
      _set: { revoked_at: "now()" }
    ) {
      id
    }
  }
`;

export const REVOKE_ALL_USER_TOKENS = `
  mutation RevokeAllUserTokens($userId: uuid!) {
    update_refresh_tokens(
      where: { user_id: { _eq: $userId }, revoked_at: { _is_null: true } }
      _set: { revoked_at: "now()" }
    ) {
      affected_rows
    }
  }
`;
