CREATE TABLE IF NOT EXISTS judges(
    id serial primary key,
    username character varying(64) NOT NULL UNIQUE,
    password character varying(72) NOT NULL,
    name character varying(128) NOT NULL,
    created_at date DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS resumes(
    id serial primary key,
    author character varying(64) NOT NULL,
    path character varying(64) NOT NULL,
    feedback text DEFAULT NULL,
    judge_id integer DEFAULT NULL,
    approved boolean DEFAULT false NOT NULL,
    sent boolean DEFAULT false NOT NULL,
    created_at date DEFAULT now() NOT NULL,

    FOREIGN KEY (judge_id) REFERENCES judges(id)
);
