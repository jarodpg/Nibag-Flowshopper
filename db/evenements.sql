CREATE TABLE IF NOT EXISTS public.consents (
    user_id         text        PRIMARY KEY,
    personalization boolean     NOT NULL DEFAULT false,
    analytics       boolean     NOT NULL DEFAULT false,
    updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.events (
    id         bigserial   PRIMARY KEY,
    user_id    text,
    session_id text        NOT NULL,
    type       text        NOT NULL,
    feature    text,
    product_id text,
    simulated  boolean     NOT NULL DEFAULT false,
    status     text        NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'rejected', 'failed')),
    error      text,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS events_user_idx ON public.events (user_id);
CREATE INDEX IF NOT EXISTS events_created_idx ON public.events (created_at);
