-- Petite base de test pour la CI et les tests end-to-end (chargée par Postgres au démarrage).
-- Mêmes tables que db/init.sql.gz, avec une dizaine de vrais produits du catalogue :
--   FS-0001 / FS-0013 : baguettes (recherche « baguette »)
--   FS-0080 / FS-0081 : même produit en 2 formats
--   FS-0014           : en rupture de stock
--   1 produit par rayon (Baby, Beverages, Food, Household, Personal Care, Pet)
-- Comptes : 3 villageois legacy (V-0001, V-0002, V-0322, sans mot de passe)
--           1 admin : admin@nibag.test / admin1234 (compte de test uniquement)

CREATE TABLE flowshopper_catalog (
  id text, name text, brand text, category text, subcategory text, description text,
  size bigint, unit text, price_bells bigint, unit_price_bells numeric, unit_price_basis text,
  labels text, allergens text, stock bigint, energy_kcal bigint, fat_g numeric, saturated_fat_g numeric,
  sugars_g numeric, salt_g numeric, protein_g numeric, fiber_g numeric, nutriscore text
);

CREATE TABLE flowshopper_users (
  user_id text, declared_diets text, declared_allergens text, favorite_categories text,
  email text UNIQUE, password_hash text, first_name text, last_name text,
  role text NOT NULL DEFAULT 'villageois' CHECK (role IN ('villageois', 'analyste', 'admin'))
);

CREATE TABLE cart_items (
  user_id text NOT NULL, product_id text NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  added_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, product_id)
);

CREATE TABLE IF NOT EXISTS public.stripe_events (
    event_id     text        PRIMARY KEY,
    processed_at timestamptz NOT NULL DEFAULT now()
);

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

CREATE TABLE flowshopper_orders (
  order_id text, user_id text, order_number bigint, order_date date, product_id text, quantity bigint
);

INSERT INTO flowshopper_catalog VALUES ('FS-0001','Coral Bay Gourmet Baguette 1 piece','Coral Bay Gourmet','Food','Bakery','A long, golden baguette with a crackly crust and soft, airy crumb, perfect for dinner parties, cheese boards and fancy picnics. Coral Bay''s finest loaf: hold it like a baton and conduct your own little feast.','1','piece','173','173.0','per piece','vegan','gluten','59','288','1.5','0.5','2.4','1.3','8.4','2.5','C');
INSERT INTO flowshopper_catalog VALUES ('FS-0013','Flowshopper Basics Baguette 1 piece','Flowshopper Basics','Food','Bakery','A classic crusty baguette with a soft white crumb, made for sandwiches, soup on the side or dipping into sauces. Same crunch, more bells left in your pocket, hm? That''s the Flowshopper Basics way!','1','piece','83','83.0','per piece','vegan','gluten','59','287','1.5','0.5','2.1','1.3','8.6','2.6','C');
INSERT INTO flowshopper_catalog VALUES ('FS-0014','Flowshopper Basics Blueberry muffins pack of 4','Flowshopper Basics','Food','Bakery','Four fluffy blueberry muffins with bursts of fruit in every bite, great for school snacks, quick breakfasts and coffee breaks. Why pay more for muffins? Nook''s house brand keeps the berries in and the bells in your wallet.','4','piece','286','71.5','per piece','vegetarian','eggs|gluten|milk','0','443','23.9','4.2','29.5','0.9','5.9','1.6','E');
INSERT INTO flowshopper_catalog VALUES ('FS-0080','Flowshopper Basics Free-range eggs pack of 12','Flowshopper Basics','Food','Dairy & Eggs','A dozen free-range eggs for family breakfasts, cakes, quiches and weekend pancakes. Free-range hens, friendly prices. Twelve fresh chances to finally flip the perfect omelette!','12','piece','300','25.0','per piece','vegetarian|gluten_free','eggs','124','140','9.8','2.6','0.3','0.3','12.7','0.0','A');
INSERT INTO flowshopper_catalog VALUES ('FS-0081','Flowshopper Basics Free-range eggs pack of 6','Flowshopper Basics','Food','Dairy & Eggs','Six free-range eggs, ready for scrambled eggs, a quick frittata or a batch of muffins. A thrifty half-dozen that fits nicely in a small fridge and a small budget.','6','piece','175','29.2','per piece','vegetarian|gluten_free','eggs','81','140','9.8','2.6','0.3','0.3','12.7','0.0','A');
INSERT INTO flowshopper_catalog VALUES ('FS-0572','Driftwood Farms Apple juice 1 L','Driftwood Farms','Beverages','Juices & Smoothies','Organic apple juice with a sweet, orchard-fresh flavour, perfect at breakfast, in lunchboxes, for picnics or as a base for fruit punch. Pressed from apples that grew up listening to the farm roosters.','1000','ml','276','276.0','per L','vegan|gluten_free|organic',NULL,'134','49','0.1','0.0','10.9','0.0','0.2','0.2','C');
INSERT INTO flowshopper_catalog VALUES ('FS-0637','Flowshopper Basics 30 L trash bags pack of 20','Flowshopper Basics','Household','Cleaning','Plastic 30 L trash bags for kitchen bins, bathroom bins and everyday household rubbish, with a simple tie-top. Basic, strong enough and cheap, so your bells stay out of the bin.','20','piece','247','12.3','per piece',NULL,NULL,'136',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO flowshopper_catalog VALUES ('FS-0742','Flowshopper Basics Body lotion 250 ml','Flowshopper Basics','Personal Care','Hair & Body','Body lotion with a light, smooth texture for moisturising skin after the shower or before bed. Soft skin, small price, big smile.','250','ml','276','1104.0','per L',NULL,NULL,'121',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
INSERT INTO flowshopper_catalog VALUES ('FS-0837','Driftwood Farms Baby cereal 250 g','Driftwood Farms','Baby','Baby','Organic baby cereal made from grains, a soft powder to mix with milk for a warm, smooth breakfast or supper bowl during weaning. Countryside comfort in every spoonful, just like on the old farm.','250','g','554','2216.0','per kg','vegetarian|organic','gluten','86','386','2.0','0.6','31.6','0.0','10.0','4.5',NULL);
INSERT INTO flowshopper_catalog VALUES ('FS-0867','Flowshopper Basics Cat litter 10 kg','Flowshopper Basics','Pet','Pet','Big bag of clumping cat litter for litter trays, easy to scoop and keeping the corner tidy. Ten kilos of thrifty tidiness; your cat may still pretend it was the dog.','10000','g','555','55.5','per kg',NULL,NULL,'141',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL);

INSERT INTO flowshopper_users (user_id, declared_allergens, favorite_categories) VALUES
  ('V-0001', NULL, 'Bakery'),
  ('V-0002', NULL, NULL),
  ('V-0322', 'gluten', NULL);
INSERT INTO flowshopper_users (user_id, email, password_hash, first_name, last_name, role) VALUES
  ('admin-test', 'admin@nibag.test', '$2b$10$GUPD1gHMJOHpn4MJnprCEe0f4y2j2LwNMrI7mpQ.W9UuVPNnNpPdu', 'Admin', 'Test', 'admin'),
  ('analyste-test', 'analyste@nibag.test', '$2b$10$YgQ.txslwXqPwEy5lHmmp.y2rqrTpN302wrpXCgPPCoRg1zHil89O', 'Analyste', 'Test', 'analyste');

INSERT INTO consents (user_id, personalization, analytics) VALUES
  ('V-0001', false, false), ('V-0002', false, false), ('V-0322', false, false),
  ('admin-test', false, false), ('analyste-test', false, false);

INSERT INTO flowshopper_orders VALUES
  ('O-000001', 'V-0001', 1, '2026-01-05', 'FS-0001', 2),
  ('O-000001', 'V-0001', 1, '2026-01-05', 'FS-0080', 1),
  ('O-000002', 'V-0322', 1, '2026-02-10', 'FS-0013', 1),
  ('O-000002', 'V-0322', 1, '2026-02-10', 'FS-0837', 3),
  ('O-000003', 'V-0001', 2, '2026-03-02', 'FS-0001', 1);
