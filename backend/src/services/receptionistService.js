import { pool } from "../config/database.js";

export const getReceptionistOverview = async (date, timeZone) => {
  const [summary, todaySchedule, upcomingAppointments, recentPatients] = await Promise.all([
    pool.query(
      `WITH bounds AS (
         SELECT ($1::date::timestamp AT TIME ZONE $2::text) AS day_start,
                (($1::date + 1)::timestamp AT TIME ZONE $2::text) AS day_end
       )
       SELECT
         (SELECT COUNT(*)::int FROM patients) AS total_patients,
         (SELECT COUNT(*)::int
          FROM appointments a, bounds
          WHERE a.start_time >= bounds.day_start AND a.start_time < bounds.day_end) AS today_appointments,
         (SELECT COUNT(*)::int
          FROM appointments
          WHERE start_time >= CURRENT_TIMESTAMP
            AND status IN ('SCHEDULED', 'CONFIRMED')) AS upcoming_appointments,
         (SELECT COUNT(*)::int FROM appointments WHERE status = 'COMPLETED') AS completed_appointments,
         (SELECT COUNT(*)::int FROM appointments WHERE status = 'CANCELLED') AS cancelled_appointments`,
      [date, timeZone],
    ),
    pool.query(
      `WITH bounds AS (
         SELECT ($1::date::timestamp AT TIME ZONE $2::text) AS day_start,
                (($1::date + 1)::timestamp AT TIME ZONE $2::text) AS day_end
       )
       SELECT a.id,
              a.patient_id,
              p.first_name || ' ' || p.last_name AS patient_name,
              d.first_name || ' ' || d.last_name AS dentist_name,
              a.start_time,
              a.end_time,
              a.status,
              a.reason
       FROM appointments a
       JOIN patients p ON p.id = a.patient_id
       JOIN dentists d ON d.id = a.dentist_id
       CROSS JOIN bounds
       WHERE a.start_time >= bounds.day_start
         AND a.start_time < bounds.day_end
       ORDER BY a.start_time, a.id`,
      [date, timeZone],
    ),
    pool.query(
      `SELECT a.id,
              a.patient_id,
              p.first_name || ' ' || p.last_name AS patient_name,
              d.first_name || ' ' || d.last_name AS dentist_name,
              a.start_time,
              a.end_time,
              a.status,
              a.reason
       FROM appointments a
       JOIN patients p ON p.id = a.patient_id
       JOIN dentists d ON d.id = a.dentist_id
       WHERE a.start_time >= CURRENT_TIMESTAMP
         AND a.status IN ('SCHEDULED', 'CONFIRMED')
       ORDER BY a.start_time, a.id
       LIMIT 8`,
    ),
    pool.query(
      `SELECT id, first_name, last_name, phone, created_at
       FROM patients
       ORDER BY created_at DESC, id DESC
       LIMIT 6`,
    ),
  ]);

  return {
    summary: summary.rows[0],
    today_schedule: todaySchedule.rows,
    upcoming_appointments: upcomingAppointments.rows,
    recent_patients: recentPatients.rows,
  };
};
