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

-- name: get_all_judges :many
SELECT id, name FROM judges;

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

-- name: create_candidate :exec
INSERT INTO candidates(email) VALUES ($1);

-- name: get_candidate :one
SELECT *
FROM candidates
WHERE email = $1;

-- name: get_last_resume_id :one
SELECT MAX(id) FROM resumes;

-- name: create_resume :exec
INSERT INTO resumes(
    id,
    candidate_id,
    subject,
    content,
    pdf_path,
    created_at
) VALUES (
    $1,
    $2,
    $3,
    $4,
    $5,
    $6
);

-- name: count_resumes :one
SELECT COUNT(resumes.id)
FROM resumes
INNER JOIN candidates ON candidates.id = resumes.candidate_id
WHERE candidates.email = $1;

-- name: get_resume_pdf_path :one
SELECT pdf_path FROM resumes WHERE id = $1;

-- name: get_resume_histories :many
SELECT id, subject, content, pdf_path, state
FROM resumes
WHERE 
    candidate_id = (SELECT candidate_id FROM resumes WHERE resumes.id = $1) AND
    state IN ('approved', 'archived' )
ORDER BY created_at DESC;

-- name: get_resumes :many
SELECT resumes.id, subject, content, pdf_path, state, created_at
FROM resumes
INNER JOIN candidates ON candidates.id = resumes.candidate_id
WHERE 
    judge_id = $1 AND
    state IN ('pending', 'finished')
ORDER BY state, created_at DESC;

-- name: feedback_resume :exec
UPDATE resumes
SET
    score = $2,
    feedback = $3,
    state = 'finished'
WHERE 
    id = $1 AND
    state IN ('pending', 'finished');

-- name: get_all_resumes :many
-- SELECT 
--     resumes.id,
--     subject,
--     content,
--     pdf_path,
--     state,
--     candidates.email as candidate_email,
--     judges.name as judge_name
    
-- FROM resumes
-- INNER JOIN candidates ON candidates.id = candidate_id
-- LEFT JOIN judges ON judges.id = candidates.judge_id;
SELECT 
    resumes.id,
    resumes.subject,
    resumes.content,
    resumes.pdf_path,
    resumes.state,
    candidates.email AS candidate_email,
    judges.name AS judge_name,
    resumes.created_at  
FROM resumes
INNER JOIN candidates ON candidates.id = resumes.candidate_id
LEFT JOIN judges ON judges.id = candidates.judge_id;

-- name: assign_resumes :exec
UPDATE candidates
SET judge_id = $2
WHERE candidates.id = (SELECT candidate_id FROM resumes WHERE resumes.id = $1);

-- name: change_assigned_resumes_state :exec
UPDATE resumes
SET state = 'pending'
WHERE candidate_id = (SELECT candidate_id FROM resumes WHERE resumes.id = $1);

-- name: get_judge_overview :many
SELECT 
    resumes.id,
    resumes.state,
    candidates.email,
    resumes.content,
    resumes.created_at,
    CASE 
        WHEN resumes.state != 'pending' THEN resumes.feedback
        ELSE NULL
    END AS feedback,
    CASE 
        WHEN resumes.state != 'pending' THEN resumes.score
        ELSE NULL
    END AS score
FROM resumes
INNER JOIN candidates ON candidates.id = resumes.candidate_id
INNER JOIN judges ON judges.id = candidates.judge_id
WHERE judges.id = $1;

-- name: approve_feedback :exec
UPDATE resumes
SET state = 'approved'
WHERE resumes.id = $1;

-- name: reject_feedback :exec
UPDATE resumes
SET 
    state = 'pending',
    feedback = NULL,
    score = NULL
WHERE resumes.id = $1;

-- name: get_approved_feedbacks :many
SELECT 
    resumes.id,
    score,
    feedback,
    candidates.email
FROM resumes
INNER JOIN candidates on candidates.id = candidate_id
WHERE state = 'approved';

-- name: archive_resume :exec
UPDATE resumes
SET state = 'archived'
WHERE id = $1;
