-- name: create_judge :exec
INSERT INTO judges (
    username,
    password,
    name
) VALUES (
    $1,
    $2,
    $3
);

-- name: get_judge :one
SELECT id, username, password
FROM judges
WHERE id = $1
LIMIT 1;

-- name: get_judge_by_username :one
SELECT id, username, password
FROM judges
WHERE username = $1
LIMIT 1;

-- name: get_last_resume_id :one
SELECT MAX(id) as max FROM resumes;

-- name: get_new_resumes :many
SELECT id, path
FROM resumes
WHERE judge_id IS NULL;

-- name: get_resume_by_id :one
SELECT path
FROM resumes
WHERE id = $1
LIMIT 1;

-- name: add_feedback :one
UPDATE resumes
SET
    feedback = $2,
    judge_id = $3
WHERE
    id = $1 AND
    judge_id IS NULL
RETURNING id;

-- name: get_unapproved_resume :one
SELECT resumes.id, path, judges.name as judge_name, feedback
FROM resumes
INNER JOIN judges ON judges.id = resumes.judge_id
WHERE approved = false AND judge_id IS NOT NULL
LIMIT 1;

-- name: approve_resume :exec
UPDATE resumes SET approved = true WHERE id = $1;

-- name: create_resume :exec
INSERT INTO resumes (id, author, path, created_at)
VALUES ($1, $2, $3, $4);

-- name: get_resumes_to_sent :many
SELECT id, author, feedback 
FROM resumes 
WHERE
    feedback IS NOT NULL AND
    sent = false AND
    approved = true;

-- name: archive_resume :exec
UPDATE resumes SET sent = true WHERE id = $1;
