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

-- name: get_new_resumes :many
SELECT id, path
FROM resumes
WHERE judge_id IS NULL;

-- name: get_pending_resumes :one
SELECT path
FROM resumes
WHERE approved = false AND id = $1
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

-- name: create_resume :exec
INSERT INTO resumes (author, path, created_at)
VALUES ($1, $2, $3);

-- name: get_resumes_to_sent :many
SELECT id, author, feedback 
FROM resumes 
WHERE
    feedback IS NOT NULL AND
    sent = false AND
    approved = true;

-- name: archive_resume :exec
UPDATE resumes SET sent = true WHERE id = $1;
