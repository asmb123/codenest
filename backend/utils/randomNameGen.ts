import { uniqueNamesGenerator, adjectives, animals } from "unique-names-generator";
import { pool } from "./db";

export const randomNameGen = async (userId: string): Promise<string> => {
    const name = uniqueNamesGenerator({
        dictionaries: [adjectives, animals],
        length: 2,
        separator: "-"
    });

    const result = await pool.query(
        `
      SELECT EXISTS (
        SELECT 1
        FROM user_buckets
        WHERE id = $1
          AND bucket_name = $2
      ) AS exists
    `,
        [userId, name]
    );

    if (!result.rows[0].exists) {
        return name;
    }

    return randomNameGen(userId);
};