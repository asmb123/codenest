-- migrate:up
CREATE TABLE user_buckets (
    id TEXT NOT NULL,
    bucket_name TEXT NOT NULL,

    PRIMARY KEY (id, bucket_name),

    CONSTRAINT user_buckets_user_id_fk
        FOREIGN KEY (id)
        REFERENCES "user"(id)
        ON DELETE CASCADE
);
    
-- migrate:down

DROP TABLE user_buckets;