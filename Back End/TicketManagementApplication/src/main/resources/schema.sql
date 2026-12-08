CREATE TABLE users (
                       id BIGSERIAL PRIMARY KEY,
                       name VARCHAR(100) NOT NULL,
                       email VARCHAR(150) UNIQUE NOT NULL,
                       password VARCHAR(255) NOT NULL,
                       role VARCHAR(30)
);

CREATE TABLE projects (
                          id BIGSERIAL PRIMARY KEY,
                          name VARCHAR(150) NOT NULL,
                          description VARCHAR(1000),
                          status VARCHAR(255) NOT NULL,
                          owner_id BIGINT NOT NULL,
                          created_at TIMESTAMP NOT NULL,
                          updated_at TIMESTAMP NOT NULL,
                          CONSTRAINT fk_project_owner FOREIGN KEY (owner_id) REFERENCES users(id)
);

CREATE TABLE project_members (
                                  project_id BIGINT NOT NULL,
                                  user_id BIGINT NOT NULL,
                                  PRIMARY KEY (project_id, user_id),
                                  CONSTRAINT fk_pm_project FOREIGN KEY (project_id) REFERENCES projects(id),
                                  CONSTRAINT fk_pm_user FOREIGN KEY (user_id) REFERENCES users(id)
);