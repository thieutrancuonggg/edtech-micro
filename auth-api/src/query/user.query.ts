export const GET_USER_BY_EMAIL = `
  query GetUserByEmail($email: String!) {
    users(where: { email: { _eq: $email }, deleted_at: { _is_null: true } }) {
      id
      email
      password_hash
      full_name
      phone
      role
      status
      google_id
      avatar_url
      last_login_at
      created_at
    }
  }
`;

export const GET_USER_BY_ID = `
  query GetUserById($id: uuid!) {
    users_by_pk(id: $id) {
      id
      email
      full_name
      phone
      role
      status
      google_id
      avatar_url
      last_login_at
      created_at
      updated_at
    }
  }
`;

export const GET_USER_BY_GOOGLE_ID = `
  query GetUserByGoogleId($googleId: String!) {
    users(where: { google_id: { _eq: $googleId }, deleted_at: { _is_null: true } }) {
      id
      email
      full_name
      phone
      role
      status
      google_id
      avatar_url
    }
  }
`;

export const INSERT_USER = `
  mutation InsertUser($object: users_insert_input!) {
    insert_users_one(object: $object) {
      id
      email
      full_name
      role
      status
      created_at
    }
  }
`;

export const UPDATE_USER_STATUS = `
  mutation UpdateUserStatus($id: uuid!, $status: user_status!) {
    update_users_by_pk(pk_columns: { id: $id }, _set: { status: $status, updated_at: "now()" }) {
      id
      status
    }
  }
`;

export const UPDATE_USER_LAST_LOGIN = `
  mutation UpdateLastLogin($id: uuid!) {
    update_users_by_pk(pk_columns: { id: $id }, _set: { last_login_at: "now()", updated_at: "now()" }) {
      id
    }
  }
`;

export const UPDATE_USER_GOOGLE_ID = `
  mutation UpdateUserGoogleId($id: uuid!, $googleId: String!, $avatarUrl: String) {
    update_users_by_pk(
      pk_columns: { id: $id }
      _set: { google_id: $googleId, avatar_url: $avatarUrl, updated_at: "now()" }
    ) {
      id
    }
  }
`;

export const UPDATE_USER_PASSWORD = `
  mutation UpdateUserPassword($id: uuid!, $passwordHash: String!) {
    update_users_by_pk(
      pk_columns: { id: $id }
      _set: { password_hash: $passwordHash, updated_at: "now()" }
    ) {
      id
    }
  }
`;
