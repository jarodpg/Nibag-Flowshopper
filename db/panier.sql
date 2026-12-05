CREATE TABLE IF NOT EXISTS public.cart_items (
    user_id    text        NOT NULL,
    product_id text        NOT NULL,
    quantity   integer     NOT NULL CHECK (quantity > 0),
    added_at   timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, product_id)
);
