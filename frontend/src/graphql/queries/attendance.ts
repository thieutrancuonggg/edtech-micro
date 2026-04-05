import { gql } from '@apollo/client';

export const GET_ATTENDANCE_BY_CLASS_DATE = gql`
  query GetAttendanceByClassDate($classId: uuid!, $classDate: date!) {
    enrollments(where: { class_id: { _eq: $classId }, status: { _eq: "active" } }, order_by: { student: { full_name: asc } }) {
      id
      student { id full_name avatar_url }
      attendances(where: { class_date: { _eq: $classDate } }) {
        id status note
      }
    }
  }
`;

export const GET_ATTENDANCE_SUMMARY = gql`
  query GetAttendanceSummary($enrollmentId: uuid!) {
    attendances(where: { enrollment_id: { _eq: $enrollmentId } }, order_by: { class_date: desc }) {
      id class_date status note
    }
  }
`;
