CREATE TABLE IF NOT EXISTS judges(
    id serial primary key,
    username character varying(64) NOT NULL UNIQUE,
    password character varying(72) NOT NULL,
    name character varying(128) NOT NULL,
    created_at timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS candidates(
    id serial primary key,
    email character varying(64) NOT NULL UNIQUE,
    judge_id integer DEFAULT NULL,

    FOREIGN KEY (judge_id) REFERENCES judges(id)
);

CREATE TYPE resume_state AS ENUM (
    'pending',
    'finished',
    'approved',
    'archived'
);

CREATE TABLE IF NOT EXISTS resumes(
    id serial primary key,
    gmail_id text NOT NULL,
    candidate_id integer NOT NULL,
    subject text NOT NULL,
    content text NOT NULL,
    pdf_path character varying(64) NOT NULL,
    state resume_state DEFAULT 'pending' NOT NULL,
    created_at timestamp DEFAULT now() NOT NULL,

    score int DEFAULT NULL,
    feedback text DEFAULT NULL,

    FOREIGN KEY(candidate_id) REFERENCES candidates(id)
);
