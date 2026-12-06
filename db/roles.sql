ALTER TABLE public.flowshopper_users
    ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'villageois'
    CHECK (role IN ('villageois', 'analyste', 'admin'));

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns
               WHERE table_name = 'flowshopper_users' AND column_name = 'is_admin') THEN
        UPDATE public.flowshopper_users SET role = 'admin' WHERE is_admin;
        ALTER TABLE public.flowshopper_users DROP COLUMN is_admin;
    END IF;
END $$;
