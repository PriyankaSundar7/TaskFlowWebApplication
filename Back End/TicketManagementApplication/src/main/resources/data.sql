
INSERT INTO users (name, email, password, role)
SELECT 'John', 'john@gmail.com', 'temporary-password-1', 'USER'
    WHERE NOT EXISTS (
    SELECT 1 FROM users WHERE email = 'john@gmail.com'
);

INSERT INTO users (name, email, password, role)
SELECT 'David', 'david@gmail.com', 'temporary-password-2', 'ADMIN'
    WHERE NOT EXISTS (
    SELECT 1 FROM users WHERE email = 'david@gmail.com'
);

INSERT INTO users (name, email, password, role)
SELECT 'Saroj', 'saroj@gmail.com', 'saroj7', 'MANAGER'
    WHERE NOT EXISTS (
    SELECT 1 FROM users WHERE email = 'priya@gmail.com'
);
