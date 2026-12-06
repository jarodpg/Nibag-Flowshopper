DELETE FROM events WHERE user_id IN (SELECT user_id FROM flowshopper_users WHERE email LIKE '%@simulateur.nibag');
DELETE FROM consents WHERE user_id IN (SELECT user_id FROM flowshopper_users WHERE email LIKE '%@simulateur.nibag');
DELETE FROM cart_items WHERE user_id IN (SELECT user_id FROM flowshopper_users WHERE email LIKE '%@simulateur.nibag');
DELETE FROM flowshopper_users WHERE email LIKE '%@simulateur.nibag';
