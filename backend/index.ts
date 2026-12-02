import express from "express";
import cors from "cors";
import { copyFolder, createFolder, getReadFileUrl, listFiles } from "./utils/objectStore";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./utils/auth";
import { configDotenv } from "dotenv";
import { pool } from "./utils/db";
import { randomNameGen } from "./utils/randomNameGen";

configDotenv();

const app = express();

app.use(express.json());
app.use(cors({
  origin: process.env.FRONTEND_URL,
  methods: ['GET', 'POST'],
  credentials: true
}));

app.get('/', (req, res) => {
  res.send("Server working");
})

app.all('/api/auth/{*any}', toNodeHandler(auth));

app.post('/api/check-email', async (req, res) => {
  const { email } = req.body;
  const result = await pool.query(
    `SELECT id FROM "user" WHERE email = $1 LIMIT 1`,
    [email]
  );
  res.json({
    exists: result.rowCount! > 0
  });
})

// app.post('/base-folders', async (req, res) => {
//   try {
//     const { userId, lang } = req.body;
//     const buck_name = await randomNameGen(userId);
//     console.log(buck_name);
//     await createUserBucket(buck_name);
//     await copyFolder(
//       "codenest",
//       `${lang}/`,
//       buck_name
//     );

//     const files: string[] = await listFiles(buck_name);
//     const readfileurl: string[] = await Promise.all(
//       files.map(currVal => getReadFileUrl("codenest", currVal))
//     );
//     res.status(200).json({
//       success: true,
//       data: readfileurl
//     });
//   } catch (error) {
//     console.error("Error in POST: /base-folders", error);
//     res.status(500).json({
//       success: false,
//       error: error
//     })
//   }
// })

app.post("/base-folders", async (req, res) => {
  try {
    const { username, userId, lang } = req.body;

    const bucketName = "codenest";

    const randName = await randomNameGen(username);


    await createFolder("codenest", `${username}`);

    await copyFolder(
      "codenest",
      `${lang}/`,
      `${username}/${randName}/`
    );




    console.log("codenest folder: ", `codenest/${userId}`);

    const files = await listFiles("codenest", `${lang}`);

    const readFileUrls = await Promise.all(
      files.map(key =>
        getReadFileUrl(bucketName, key)
      )
    );

    res.status(200).json({
      success: true,
      data: readFileUrls,
    });

  } catch (error) {
    console.error("Error in POST: /base-folders", error);

    res.status(500).json({
      success: false,
      error,
    });
  }
});

app.listen(process.env.PORT, () => {
  console.log(`Server working on ${process.env.PORT}`)
})