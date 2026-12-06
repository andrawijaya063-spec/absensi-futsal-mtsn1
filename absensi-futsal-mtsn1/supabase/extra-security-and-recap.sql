-- Jalankan SQL tambahan ini setelah tabel awal dan akun admin pertama sudah dibuat.
-- Fungsi rekap hanya mengembalikan angka agregat, bukan data pribadi peserta.
CREATE OR REPLACE FUNCTION public.attendance_summary()
RETURNS TABLE (
  schedule_id UUID,
  title TEXT,
  participant_total BIGINT,
  present_total BIGINT,
  absent_total BIGINT,
  attendance_percentage NUMERIC
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    s.id,
    s.title,
    (SELECT COUNT(*) FROM public.profiles p WHERE p.role = 'peserta') AS participant_total,
    COUNT(a.id) AS present_total,
    GREATEST(
      (SELECT COUNT(*) FROM public.profiles p WHERE p.role = 'peserta') - COUNT(a.id),
      0
    ) AS absent_total,
    CASE
      WHEN (SELECT COUNT(*) FROM public.profiles p WHERE p.role = 'peserta') = 0 THEN 0
      ELSE ROUND(
        COUNT(a.id)::NUMERIC * 100 /
        (SELECT COUNT(*) FROM public.profiles p WHERE p.role = 'peserta'),
        1
      )
    END AS attendance_percentage
  FROM public.schedules s
  LEFT JOIN public.attendance a ON a.schedule_id = s.id
  GROUP BY s.id, s.title, s.schedule_date
  ORDER BY s.schedule_date;
$$;

REVOKE ALL ON FUNCTION public.attendance_summary() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.attendance_summary() TO authenticated;
